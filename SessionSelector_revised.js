//@OnlyCurrentDoc

//Written primarily by Fergus. Based lightly off of code and concepts provided by UNSW TTGSOC IT team.

// Section 1: Google Sheets integration
// Builds the sidebar HTML and connects the spreadsheet menu to the selector.
// =====================================================================================================
defaultFormOptions = ["1,0.7,0.4,0.1", "-10000,0.6", "-1000000,-10000", "2,4", "100000", "checked=true", ""]

formStart = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>change html content </title>

  <script>
     function submitForm() {
      document.getElementById("submitButton").value="Loading...";
      google.script.run.submit(document.getElementById("submissionForm"));
     }
   </script>
</head>

<body>
   <form id="submissionForm">

    <h3>Options</h3>
`
formEnd = `
<h3>Instructions and Rules</h3>

    <p>1. The printout from calculation will appear above these instructions. Each row is a session, beginning with the name of the session and followed by the players assigned to it, separated by commas.<br>2. Don't write anything on the sheet other than what's in the table.<br>3. Make sure no players share usernames and no sessions share names.<br>4. You can have more than three ranking questions but always name them "Nth preference?"<br>5.1 Weighting is the scoring for a given permutation. You can edit these values, where each line is written as [1st place, 2nd place... Nth place], [Disliked player, Liked player], [Min, max players] respectively. Remember to follow the syntax or the sidebar will freeze and you won't know why.<br>5.2 Max/min players applies a weighting penalty if there are more or less players than that in a session.<br>5.3 Iterations is the number of permutations that the program will try. The higher the number, the more accurate, but the longer it takes. Be aware that the program will timeout if computation exceeeds 6 minutes, so beware of making this number higher than about 1000000.<br>5.4 Pre-check mode should be toggled if you want the program to automatically find possible typos that players have written for their disliked and liked players but not perform the actual calculation. Full mode will perform the full calculation.<br>6. No session name should have a comma inside. (eg. "Jimmy's table 12-5pm" is acceptable but "Jimmy's table, 12-5pm" is not.)</p>

   </form>

   <p><i>Created by Fergus</i></p>

  <script>
  function changeHeader() {
    // unused
  }
  </script>
</body>
</html>
`

// Register the Session Selector menu when the spreadsheet opens.
function onOpen() {
 SpreadsheetApp
   .getUi()
   .createMenu("Session Selector")
   .addItem("New computation", "showSidebar")
   .addToUi();
}

// Display the sidebar when the menu item is selected.
function showSidebar(sidebarOptions = defaultFormOptions, resultMarkup = "<p>-</p>") {
 // Populate the form using the provided settings or the default values.
 var sidebarOptions = `
 <label for="weighting">Weighting ranked</label>
    <input type="text" id="weightingRanked" value="` + sidebarOptions[0] + `" name="weightingRanked"><br>
    <label for="weighting">Weighting players</label>
    <input type="text" id="weightingPlayers" value="` + sidebarOptions[1] + `" name="weightingPlayers"><br>
    <label for="weighting">Weighting MinMax</label>
    <input type="text" id="weightingMinMax" value="` + sidebarOptions[2] + `" name="weightingMinMax"><br>

    <label for="minMaxPlayers">Min/Max players</label>
    <input type="text" id="minMaxPlayers" value="` + sidebarOptions[3] + `" name="minMaxPlayers"><br>
    <label for="iterations">Iterations</label>
    <input type="number" id="iterations" value="` + sidebarOptions[4] + `" name="iterations"><br>

    <input type="radio" id="html" name="mode" value="Pre-check" ` + sidebarOptions[5] + `>
    <label for="preCheck">Pre-check</label>
    <input type="radio" id="css" name="mode" value="Full" ` + sidebarOptions[6] + `>
    <label for="full">Full</label><br><br>
    
    <input type="button" id="submitButton" value="Submit" onclick="submitForm();"><br>

    <h3>Printout</h3>
  `

 // Render the form and insert the latest calculation result between its sections.
 var sidebar = HtmlService.createHtmlOutput(formStart + sidebarOptions + resultMarkup + formEnd);
 sidebar.setTitle("Session Selector");
 SpreadsheetApp.getUi().showSidebar(sidebar);
}

function submit(form) {
 // Read the form, run the selector, and display its result in a fresh sidebar.
 // Read the populated range of the current sheet.
 var sheet = SpreadsheetApp.getActiveSheet();
 var responses = sheet.getDataRange().getValues()

 // Parse the three comma-separated weighting inputs into numeric arrays.
 var allWeights = []
 var parsedWeights
 
 parsedWeights = form.weightingRanked.split(",")
 for(var i = 0; i < parsedWeights.length; i++){
  parsedWeights[i] = Number(parsedWeights[i])
 }
 allWeights.push(parsedWeights);
 parsedWeights = form.weightingPlayers.split(",")
 for(var i = 0; i < parsedWeights.length; i++){
  parsedWeights[i] = Number(parsedWeights[i])
 }
 allWeights.push(parsedWeights);
 parsedWeights = form.weightingMinMax.split(",")
 for(var i = 0; i < parsedWeights.length; i++){
  parsedWeights[i] = Number(parsedWeights[i])
 }
 allWeights.push(parsedWeights);

 // Only Full mode should proceed to the randomized search.
 var runFullSearch = false
 if(form.mode == "Full"){
  runFullSearch = true
 }

 // Parse the minimum and maximum table sizes separately.
 var playerLimits = []
 playerLimits = form.minMaxPlayers.split(",")
 for(var i = 0; i < playerLimits.length; i++){
  playerLimits[i] = Number(playerLimits[i])
 }

 // Compute the result and prepare it for display as HTML.
 var calculationResults = SESSIONSELECTOR(responses, runFullSearch, playerLimits, form.iterations, allWeights)
 var formattedResults = ""

 // Switch to table formatting after the result heading appears.
 var printingTables = 0
 for(var i = 0; i < calculationResults.length; i++){
  if (printingTables == 0){
    formattedResults += calculationResults[i] + "<br>"
  } else {
    // Format each table with its name, size, and comma-separated players.
    formattedResults += "<i>" + calculationResults[i][0] + "</i> (" + (calculationResults[i].length - 1) + ") " + calculationResults[i][1]
    for (var j = 2; j < calculationResults[i].length; j++){
      formattedResults += ", " + calculationResults[i][j]
    }
    formattedResults += "<br>"
  }
  


  if (calculationResults[i] == "Best tables:"){
    printingTables = 1
  }
 }
 
 // Preserve the submitted form values, including the selected radio option.
 var savedOptions = []
 savedOptions.push(form.weightingRanked)
 savedOptions.push(form.weightingPlayers)
 savedOptions.push(form.weightingMinMax)
 savedOptions.push(form.minMaxPlayers)
 savedOptions.push(form.iterations)
 if(form.mode == "Full"){
  savedOptions.push("")
  savedOptions.push("checked=true")
 } else {
  savedOptions.push("checked=true")
  savedOptions.push("")
 }
 
 // Update the sidebar without discarding the current settings.
 showSidebar(savedOptions, formattedResults)
}

// Section 2: Scoring and array utilities
// Shared helper functions used by SESSIONSELECTOR.
// =====================================================================================================
defaultWeighting = [
  // Scores for ranked sessions; later preferences use the final rank weight.
  [1, 0.7, 0.4, 0.1],
  // Adjustments for disliked and liked players, respectively.
  [-10000, 0.6],
  // Penalties applied to tables outside the specified size range.
  [-1000000, -10000]
]

// Fictional spreadsheet responses for local testing.
var testData = [
["Timestamp",	"Name",	"Discord username",	"Character name, class(es) and level(s)",	"Has your character been approved by the DMs?",	"Is there anyone you don't want to play with?",	"Is there anyone you do want to play with?",	"1st preference?",	"2nd preference?",	"3rd preference?",	"Remaining preferences?",	"Anything else you want to make known?"],
["2025/10/24 10:40:01 AM GMT+11",	"First    ",	"firsttheworst", "Reddius, Barbarian 1",	"Yes",	"numberofdeath,   bOAtagons",	"onlyahandful",	"     AppLes   ",	"Durians",	"Bananas",	"Cucumbers, Eggplants, Figs", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Second",	"secondthebest", "Orangeness, Wizard 1",	"Yes",	"theluckyslotter",	"sideofinfinity",	"Cucumbers",	"    Bananas",	"Apples",	"", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Third",	"hairychesthaver", "Yellow Ranger, Ranger 1",	"Yes",	"firsttheworst",	"secondthebest   ,  theluckyslotter , hairychesthaver ",	"Bananas",	"Cucumbers",	"Apples",	"Durians, Figs, Bananas, Cucumbers", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Fourth",	"      numberofdeath", "Green Greens, Paladin 1",	"Yes",	"",	"hairychesthaver",	"Durians",	"",	"Apples",	"", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Fifth",	"ONLYAHANDFUL", "Bluezy, Figther 1",	"Yes",	"theluckyslotter, MISSING_PLAYER",	"",	"Durians",	"Apples",	"Bananas",	"", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Sixth",	"bestagons", "Indigonzales, Sorcerer 1",	"Yes",	"theluckyslotter",	"",	"Bananas",	"Apples",	"Cucumbers",	"Durians", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Seventh",	"theluckyslotter", "Violet, Rogue 1",	"Yes",	"",	"hairychesthaver, PLEASE_PLAY_WITH_ME",	"Bananas",	"Apples",	"",	"", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Eighth",	"sideofinfinity", "Pinky Promise, Monk 1",	"Yes",	"",	"",	"Cucumbers",	"Apples",	"Durians", "Cucumbers", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Ninth",	"afullglass", "Darkness, Druid 1",	"Yes",	"",	"",	"Figs",	"Eggplants",	"Bananas", "Durians, Cucumbers, Apples, Figs, Eggplants", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Tenth",	"decimalage", "Sunny, Artificer 1",	"Yes",	"",	"",	"Eggplants",	"Eggplants",	"Apples", "Apples, Bananas, Durians, Cucumbers, Figs, Eggplants", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Eleventh",	"nikofromoneshot", "Rue, Cleric 1",	"Yes",	"",	"afullglass, decimalage",	"Apples",	"Bananas",	"Apples", "Figs, Eggplants", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Twelth",	"verydivisible", "Splittake, Fighter 1",	"Yes",	"sideofinfinity",	"",	"Durians",	"Bananas",	"Eggplants", "Apples, Figs, Eggplants", ""],
["2025/10/24 10:40:01 AM GMT+11",	"Thirteenth",	"bakersdozen", "Ass Jim, Paladin 1",	"Yes",	"",	"",	"Cucumbers",	"Bananas",	"Cucumbers", "Bananas, Eggplants", ""],
["2025/10/24 10:40:01 AM GMT+11",	"",	`fortune
  favours
  the
  bold`, "",	"",	"",	"",	"",	"",	"", "", ""],
]

// Extract the selected column from a two-dimensional array.
function getColumn (sourceRows, columnIndex) {
  return sourceRows.map(row => row[columnIndex]);
}

// Filter callback that keeps the first occurrence of each value.
function onlyUnique(value, index, array) {
  return array.indexOf(value) === index;
}

// Collect the values associated with each matching lookup entry.
function findLikers(target, lookupValues, matchingValues){
  var matches = []
  for(var i = 0; i < lookupValues.length; i++) {
    if (lookupValues[i] == target) {
        matches.push(matchingValues[i])
    } 
  }
  return matches
}

// Return the first index whose converted value is not an integer.
function findFirstNonNumber(array) {
    for (var i = 0; i < array.length; i++) {
    if (!(Number.isInteger(Number(array[i])))) {
      return i
    }
  }
  return -1
}

// Filter callback used to discard empty strings.
function removeBlanks (value) {
  return value != ""
}

// Exchange the rows and columns of a matrix.
function transpose(matrix) {
  const rows = matrix.length, cols = matrix[0].length;
  const grid = [];
  for (let j = 0; j < cols; j++) {
    grid[j] = Array(rows);
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      grid[j][i] = matrix[i][j];
    }
  }
  return grid;
}

// Convert the supplied ranking into a reciprocal score; -1 maps to zero.
function reciprocal(value){
  if (value == -1) {
    return 0
  } else {
    return 1 / (value + 1)
  }
}

// Score a candidate allocation against session ranks and player preferences.
// Larger totals represent more desirable allocations.
function assessment(matrix, rankedChoices, playerNames, noRef, yesRef, minMax = [2, 4], weighting = defaultWeighting){
  var score = 0
  // Each row begins with the session name, followed by assigned players.
  for(var j = 0; j < matrix.length; j++){
    for(var i = 0; i < matrix[j].length; i++){
      // Evaluate the table size once, when visiting the session name.
      if (i == 0 && matrix[j][0] != "NO_SESSION") {
        // Count the shortfall relative to the minimum table size.
        score += Math.max(1 + minMax[0] - matrix[j].length, 0) * weighting[2][0]
        // Count any players above the maximum table size.
        score += Math.max(matrix[j].length - minMax[1] - 1, 0) * weighting[2][1]

      // The NO_SESSION row receives the existing flat penalty.
      } else if (matrix[j][0] == "NO_SESSION"){
        score += weighting[0][0] * -5

      // Evaluate individual players assigned to an actual session.
      } else {
        // Look up the rank the player gave their assigned session.
        // Add the configured weight for that preference.
        score += weighting[0][Math.min(rankedChoices[playerNames.indexOf(matrix[j][i])].indexOf(matrix[j][0]), defaultWeighting[0].length - 1)]

        // Penalize each disliked player present in the same session.
        // The reference arrays may contain several usernames.
        for(var k = 0; k < noRef[playerNames.indexOf(matrix[j][i])].length; k++){
          score += Number(matrix[j].includes(noRef[playerNames.indexOf(matrix[j][i])][k]) * weighting[1][0])
        }
        // Add the bonus for each requested player in the same session.
        for(var k = 0; k < yesRef[playerNames.indexOf(matrix[j][i])].length; k++){
          score += Number(matrix[j].includes(yesRef[playerNames.indexOf(matrix[j][i])][k]) * weighting[1][1])
        }
      }
    }
  }
  return score
}

// Repeat every array element the requested number of times.
function duplicateElements(array, times) {
  return array.reduce((res, current) => {
      return res.concat(Array(times).fill(current));
  }, []);
}

// Generate combinations by selecting one option from each matrix row.
function getPermutations(matrix){
  // Start with a one-element combination for each choice in the first row.
  var output = []
  for(var i = 0; i < matrix[0].length; i++){
    output.push([matrix[0][i]])
  }

  // Extend every existing combination with each available next choice.
  for(var i = 1; i < matrix.length; i++){
    // Deep-copy the expanded combinations to avoid shared inner arrays.
    output = JSON.parse(JSON.stringify(duplicateElements(output, matrix[i].length)));
    
    // Cycle through the choices using the remainder operator.
    for(var j = 0; j < output.length; j++){
      output[j].push(matrix[i][j % matrix[i].length])
    }
  }
  
  return output
}

// Delete only the first matching element, if one exists.
function removeItemOnce(arr, value) {
  var index = arr.indexOf(value);
  if (index > -1) {
    arr.splice(index, 1);
  }
  return arr;
}

// Wrap each individual element in its own array.
function matrixify(array){
  var output = []
  for(var i = 0; i < array.length; i++){
    output.push([array[i]])
  }
  return output
}

// Return the index of the largest array element, retaining the first tie.
function indexOfMax(arr) {
    if (arr.length === 0) {
        return -1;
    }

    var max = arr[0];
    var highestIndex = 0;

    for (var i = 1; i < arr.length; i++) {
        if (arr[i] > max) {
            highestIndex = i;
            max = arr[i];
        }
    }
    return highestIndex;
}

// Generate a random integer in the supplied half-open interval.
function getRandomInt(min, max) {
  const lowerBound = Math.ceil(min);
  const upperBound = Math.floor(max);
  return Math.floor(Math.random() * (upperBound - lowerBound) + lowerBound); // The maximum is exclusive and the minimum is inclusive
}

// Filter callback that identifies non-empty entries.
function isNotEmpty(element, index, array) {
  return element != "";
}

function SESSIONSELECTOR(responses=testData, proceed = true, maximumPlayers = [2, 4], iterationsNo = 100000, weighting = defaultWeighting) {

  // Section 3: Reading and validating responses
  // Normalize spreadsheet values and assemble lookup arrays.
  // =====================================================================================================
  printOut = []

  // Normalize each cell to lowercase text, removing surrounding whitespace and line breaks.
  for (var i = 0; i < responses.length; i++){
    for (var j = 0; j < responses[i].length; j++){
      responses[i][j] = String(responses[i][j])
      responses[i][j] = responses[i][j].trim().toLowerCase()
      responses[i][j] = responses[i][j].replace(/\n+/g, '');
    }
  }

  // Detach the header row from the player responses.
  var questions = responses.shift()
  // Locate the username and player-preference columns by their normalized headers.
  var players = getColumn(responses, questions.indexOf("discord username"))
  var noRef = getColumn(responses, questions.indexOf("is there anyone you don't want to play with?"))
  var yesRef = getColumn(responses, questions.indexOf("is there anyone you do want to play with?"))

  // Remove whitespace inside the liked/disliked username lists.
  for(var i = 0; i < noRef.length; i++){
    noRef[i] = noRef[i].replace(/\s+/g, '');
    // Split each list at commas so multiple usernames can be processed.
    noRef[i] = noRef[i].split(',')
  }
  for(var i = 0; i < yesRef.length; i++){
    yesRef[i] = yesRef[i].replace(/\s+/g, '');
    yesRef[i] = yesRef[i].split(',')
  }

  // Limit the number of liked-player entries considered.
  var likedPlayerLimit = 3
  for(var i = 0; i < yesRef.length; i++){
    if (yesRef[i].length > likedPlayerLimit) {
      yesRef[i].splice(likedPlayerLimit, yesRef[i].length - likedPlayerLimit)
    }

    // Discard a player’s own username from their liked-player list.
    if (yesRef[i].indexOf(players[i]) > -1){
      yesRef[i].splice(yesRef[i].indexOf(players[i]), 1)
    }
  }

  // Store ranked columns and unranked selections separately.
  var rankedPreferenceColumns = []
  var otherPreferenceColumn
  var otherChoicesByPlayer = []
  // Identify ranked preference questions in sequence and the remaining-preferences column.
  var nextRank = 1
  for (var i = 0; i < questions.length; i++){
    if (questions[i].includes("preference")) {
      if (questions[i].includes("preferences")) {
        otherPreferenceColumn = getColumn(responses, i);
      } else if (Number(questions[i].substring(0,findFirstNonNumber(questions[i]))) == nextRank) {
        rankedPreferenceColumns.push(getColumn(responses, i));
        nextRank++
      }
    }
  }
  // Collect all ranked session selections into a single array.
  var allSessionChoices = []
    for (var i = 0; i < rankedPreferenceColumns.length; i++){
    allSessionChoices = allSessionChoices.concat(rankedPreferenceColumns[i])
  }
  // Expand the unranked selections and retain each player’s choices.
  // Google Forms separates checkbox options with a comma followed by a space.
  var unrankedChoices = [] 
  for (var i = 0; i < otherPreferenceColumn.length; i++){
    unrankedChoices = unrankedChoices.concat(otherPreferenceColumn[i].split(', '))
    otherChoicesByPlayer[i] = otherPreferenceColumn[i].split(', ')
  }
  // Combine the selections, remove blanks, and derive the session list.
  allSessionChoices = allSessionChoices.concat(unrankedChoices)
  allSessionChoices = allSessionChoices.filter(removeBlanks)
  var sessionNames = allSessionChoices.filter(onlyUnique)
  sessionNames.push("NO_SESSION") 
  
  // Build a preference row for each player.
  var choicesByPlayer = transpose(rankedPreferenceColumns)
  for (var i = 0; i < choicesByPlayer.length; i++){
    // Append the unranked session options to that player’s ranked choices.
    choicesByPlayer[i] = choicesByPlayer[i].concat(otherChoicesByPlayer[i])
    
    // Preserve NO_SESSION as an available fallback for each player.
    //if (choicesByPlayer[i].some(isNotEmpty) == false){
    if (true) {
      choicesByPlayer[i].push("NO_SESSION")
    } 
    // Exclude blank choices from the search.
    choicesByPlayer[i] = choicesByPlayer[i].filter(removeBlanks)
  }
  
  // Keep only the first occurrence of each session per player.
  for(var i = 0; i < choicesByPlayer.length; i++) {
    choicesByPlayer[i] = choicesByPlayer[i].filter(onlyUnique)
  }

  var validationIssues = [[], [], []]
  // Record liked or disliked usernames absent from the responses.
  for(var i = 0; i < noRef.length; i++){
    for(var j = 0; j < noRef[i].length; j++){
      // Ignore empty usernames when checking references.
      if(players.includes(noRef[i][j]) == false && noRef[i][j] != ""){
        validationIssues[0].push(noRef[i][j])
      }
    }
  }
  for(var i = 0; i < yesRef.length; i++){
    for(var j = 0; j < yesRef[i].length; j++){
      if(players.includes(yesRef[i][j]) == false && yesRef[i][j] != ""){
        validationIssues[1].push(yesRef[i][j])
      }
    }
  }
  printOut.push("Missing noRef: " + validationIssues[0].toString())
  printOut.push("Missing yesRef: " + validationIssues[1].toString())

  // Detect usernames appearing in more than one response.
  var duplicatesFound = 0
  for(var i = 0; i < players.length; i++){
    example = players[i]
    if(players.filter(players => players === example).length > 1){
      validationIssues[2].push(players[i])
      duplicatesFound = 1
    }
  }
  // List each duplicated username only once.
  validationIssues[2] = validationIssues[2].filter(onlyUnique)
  printOut.push("Duplicate usernames: " + validationIssues[2].toString())
  // Duplicate usernames prevent a reliable allocation, so do not run the search.
  if (duplicatesFound == 1){
    proceed = false
    printOut.push("Computation ended. Please remove duplicate usernames before proceeding.")
  }
  
  // The pre-check path returns only the validation messages.
  if (proceed == false){
    return printOut
  }

  // Section 4: Randomized allocation search
  // Start from random assignments and try alternative sessions while the score improves.
  // =====================================================================================================

  // Track the current allocation both as session rows and as one choice per player.
  var candidateTables = matrixify(sessionNames)
  var candidateAssignments = []
  var chosenSession = ""

  // Keep the strongest allocation from each random starting point.
  var iterationBestTables = []
  var iterationBestAssignments = []
  var iterationBestScore = 0
  var iterationResults = []

  for(var i = 0; i < iterationsNo; i++){
    // Reset the allocation before evaluating a new starting point.
    //console.log("Iteration " + i)
    candidateTables = matrixify(sessionNames)
    candidateAssignments = []

    // Pick one of each player’s available session choices at random.
    for(var j = 0; j < choicesByPlayer.length; j++){
      chosenSession = choicesByPlayer[j][getRandomInt(0, choicesByPlayer[j].length)]
      candidateAssignments.push(chosenSession)
    }

    // Rebuild the session rows to reflect the trial assignment.
    for(var j = 0; j < candidateAssignments.length; j++){
      candidateTables[sessionNames.indexOf(candidateAssignments[j])].push(players[j])
    }
    
    // Record the initial allocation as the current best for this iteration.
    iterationBestTables = candidateTables
    iterationBestAssignments = candidateAssignments
    iterationBestScore = assessment(candidateTables, choicesByPlayer, players, noRef, yesRef, maximumPlayers, weighting)

    var noImprovement = 1
    // Examine the alternative sessions available to each player.
    for(var j = 0; j < choicesByPlayer.length; j++){
      noImprovement = 1

      for(var k = 0; k < choicesByPlayer[j].length; k++){
        // Try assigning this player to the next possible session.
        candidateAssignments[j] = choicesByPlayer[j][k]

        // Rebuild the session rows to reflect the trial assignment.
        candidateTables = matrixify(sessionNames)
        for(var l = 0; l < candidateAssignments.length; l++){
          candidateTables[sessionNames.indexOf(candidateAssignments[l])].push(players[l])
        }
        
        // Keep an improvement and flag the need to revisit the players.
        if(assessment(candidateTables, choicesByPlayer, players, noRef, yesRef, maximumPlayers, weighting) > iterationBestScore){
          iterationBestScore = assessment(candidateTables, choicesByPlayer, players, noRef, yesRef, maximumPlayers, weighting)
          iterationBestAssignments = candidateAssignments
          iterationBestTables = candidateTables

          noImprovement = 0
        } else {
          // Otherwise, restore the previous best assignment reference.
          candidateAssignments = iterationBestAssignments
        }
      }
      // Restart at the first player when an improvement has been found.
      if(noImprovement == 0){
        j = -1        
        candidateAssignments = iterationBestAssignments

      }
    }

    // Save this iteration’s best allocation and its score.
    iterationResults.push([iterationBestTables, iterationBestScore])
  }

  // Select the highest-scoring result across the random iterations.
  var overallWinner = iterationResults[indexOfMax(getColumn(iterationResults, 1))]

  printOut.push("")
  printOut.push("Assessment score: " + overallWinner[1])
  printOut.push("Best tables:")
  for(var i = 0; i < overallWinner[0].length; i++){
    printOut.push(overallWinner[0][i])
  }


  return printOut
}